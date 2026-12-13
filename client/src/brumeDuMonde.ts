// Le brouillard de guerre et la lumière de la carte de l'Invasion (le
// propriétaire, le 10 décembre 2026 : « un brouillard de guerre et une zone qui
// avance (zone de territoire libéré) », puis, parmi les propositions : le
// brouillard « cache l'inconnu », la lumière « gagne, animée »).
//
// Tous deux sont doux par nature : ils se calculent en basse définition — un
// pixel pour huit unités du monde (`FINESSE`) — et s'étirent sur lui, lissés
// par le navigateur. Une couche du monde entier à la définition de l'écran
// aurait pesé des dizaines de mégaoctets de mémoire graphique au plus près, sur
// des téléphones qui en manquent déjà (règle `css.md`, « Dans une liste, rien
// ne garde un calque ») ; ici, deux petites images, refaites seulement quand la
// carte change ou le temps d'une avancée.
//
// Ce fichier ne garde que le calcul : flouter un masque, composer les couleurs.
// Dessiner les formes dans un masque demande un canvas (`MondeDeLInvasion`).

/** Un pixel des calques pour tant d'unités du monde. */
export const FINESSE = 8

/** Le flou d'un masque : trois passes de boîte font presque une gaussienne, en temps linéaire. */
export function flouter(masque: Float32Array, largeur: number, hauteur: number, rayon: number): Float32Array {
  if (rayon < 1) return masque
  const a = Float32Array.from(masque)
  const b = new Float32Array(a.length)
  for (let passe = 0; passe < 3; passe++) {
    boite(a, b, largeur, hauteur, rayon, true)
    boite(b, a, largeur, hauteur, rayon, false)
  }
  return a
}

function boite(src: Float32Array, dst: Float32Array, largeur: number, hauteur: number, r: number, horizontal: boolean) {
  const n = horizontal ? largeur : hauteur
  const lignes = horizontal ? hauteur : largeur
  const pas = horizontal ? 1 : largeur
  const largeurDuNoyau = 2 * r + 1
  for (let l = 0; l < lignes; l++) {
    const debut = horizontal ? l * largeur : l
    // Le bord se prolonge : un territoire au bord du monde ne s'y éteint pas.
    let somme = 0
    for (let i = -r; i <= r; i++) somme += src[debut + Math.min(n - 1, Math.max(0, i)) * pas]
    for (let i = 0; i < n; i++) {
      dst[debut + i * pas] = somme / largeurDuNoyau
      const sort = Math.max(0, i - r)
      const entre = Math.min(n - 1, i + r + 1)
      somme += src[debut + entre * pas] - src[debut + sort * pas]
    }
  }
}

/** Un bruit doux et fixe (des valeurs tirées sur une grille, lissées entre elles) : la texture du brouillard. */
export function bruit(largeur: number, hauteur: number, maille = 6, graine = 7): Float32Array {
  let s = graine
  const hasard = () => {
    s = (s * 1103515245 + 12345) & 0x7fffffff
    return s / 0x7fffffff
  }
  const gx = Math.ceil(largeur / maille) + 2
  const gy = Math.ceil(hauteur / maille) + 2
  const grille = Float32Array.from({ length: gx * gy }, hasard)
  const doux = (t: number) => t * t * (3 - 2 * t)
  const out = new Float32Array(largeur * hauteur)
  for (let y = 0; y < hauteur; y++) {
    const fy = y / maille
    const iy = Math.floor(fy)
    const ty = doux(fy - iy)
    for (let x = 0; x < largeur; x++) {
      const fx = x / maille
      const ix = Math.floor(fx)
      const tx = doux(fx - ix)
      const v00 = grille[iy * gx + ix]
      const v10 = grille[iy * gx + ix + 1]
      const v01 = grille[(iy + 1) * gx + ix]
      const v11 = grille[(iy + 1) * gx + ix + 1]
      out[y * largeur + x] = (v00 * (1 - tx) + v10 * tx) * (1 - ty) + (v01 * (1 - tx) + v11 * tx) * ty
    }
  }
  return out
}

/** Les masques d'un instant, déjà floutés, de 0 à 1 par pixel. */
export interface MasquesDuMonde {
  largeur: number
  hauteur: number
  /** Ce qu'on voit : les terres libres et les fronts. */
  vu: Float32Array
  /** Ce qui est libre, la France comprise. */
  libre: Float32Array
  /** L'emprise des Amnésiens sur les fronts, de 0 à 1. */
  emprise: Float32Array
}

/** Le bleu de la nuit qu'est le brouillard, le vert d'eau de leur emprise (`--inv-ennemi`), l'or de la lumière. */
const BRUME = [9, 15, 32] as const
const EMPRISE = [38, 128, 112] as const
const OR = [233, 196, 106] as const

/**
 * Le brouillard : épais là où l'on ne voit rien — au-delà des fronts, on ne
 * sait pas ce qui attend (« cache l'inconnu ») —, sa texture de nuages dans
 * l'épaisseur ; sur un front, le voile des Amnésiens, à leur couleur, plus
 * dense où leur emprise est forte ; rien sur ce qui est libre.
 */
export function composerLeBrouillard(m: MasquesDuMonde, texture: Float32Array, sortie: Uint8ClampedArray): void {
  for (let i = 0; i < m.vu.length; i++) {
    const n = texture[i]
    const cache = 1 - m.vu[i]
    const af = Math.min(1, cache * (0.8 + 0.2 * n) * 1.08)
    const ah = Math.max(0, m.emprise[i] - m.libre[i]) * 0.42
    const a = af + ah * (1 - af)
    const o = i * 4
    if (a <= 0.003) {
      sortie[o + 3] = 0
      continue
    }
    const clair = 1 + 0.35 * (n - 0.5)
    for (let k = 0; k < 3; k++) sortie[o + k] = (BRUME[k] * clair * af + EMPRISE[k] * ah * (1 - af)) / a
    sortie[o + 3] = a * 255
  }
}

/** La lumière : l'or de ce qui est libre, qui déborde un peu de ses côtes. */
export function composerLaLumiere(m: MasquesDuMonde, halo: Float32Array, sortie: Uint8ClampedArray): void {
  for (let i = 0; i < m.libre.length; i++) {
    const a = Math.min(1, m.libre[i] * 0.3 + halo[i] * 0.32)
    const o = i * 4
    sortie[o] = OR[0]
    sortie[o + 1] = OR[1]
    sortie[o + 2] = OR[2]
    sortie[o + 3] = a * 255
  }
}

/**
 * Où en est l'avancée de chaque territoire, `t` de 0 à 1 sur toute
 * l'animation : la lumière gagne d'abord ce qui vient d'être libéré, puis le
 * brouillard se lève sur les fronts qu'elle ouvre.
 */
export const avanceeDeLaLumiere = (t: number) => Math.min(1, Math.max(0, t / 0.62))
export const leveeDuBrouillard = (t: number) => Math.min(1, Math.max(0, (t - 0.42) / 0.58))
