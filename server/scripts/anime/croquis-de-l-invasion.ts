// Le croquis de la carte de l'Invasion, que la chaîne des décors donne au
// modèle avec sa consigne (`decors.ts`, l'image `invasion-carte`) : la carte
// n'est pas un planisphère — l'Europe y est grande au milieu, les Amériques
// serrées à gauche, l'Asie à droite (`TERRITOIRES`, `shared/invasion.ts`,
// les places de la maquette) —, et une carte du monde peinte d'après des mots
// aurait mis ses terres ailleurs que les points des territoires. Ses terres
// sont donc tracées ici autour de ces points, et le modèle les repeint où elles
// sont, comme une marche du podium sur son gabarit (`gabarit-marche.ts`).
//
// Le cadre : 5:4, le format du modèle le plus proche de la carte (358 × 300,
// `.inv-carte`) ; la carte en est la bande du milieu, `CADRE_DE_LA_CARTE`, que
// l'assemblage découpe — les points s'y posent en pourcentages, comme à l'écran.

import { BASE, TERRITOIRES } from '../../../shared/invasion'

/** Le croquis en pixels, et la bande de la carte dedans : 358 × 300 au milieu d'un 5:4. */
export const CADRE_DE_LA_CARTE = { largeur: 1250, hauteur: 1000, gauche: (1250 - (1000 * 358) / 300) / 2, carte: (1000 * 358) / 300 }

type Point = readonly [number, number]

/**
 * Les terres, en pourcentages de la carte (x de sa largeur, y de sa hauteur),
 * tracées autour des points de `TERRITOIRES` : chaque territoire tombe dans
 * la sienne (`croquis-de-l-invasion` le vérifie en le construisant). Lissées
 * en courbes au tracé : le modèle en fait des côtes.
 */
export const TERRES: readonly (readonly Point[])[] = [
  // L'Amérique du Nord : le Canada, les États-Unis, le Mexique.
  [[1, 6], [10, 3.5], [20, 4.5], [25, 9], [23, 14], [19, 18], [21, 25], [19, 31], [18, 40], [16, 48], [14, 55], [13, 62], [13.5, 69], [10, 71], [6, 67], [3.5, 58], [1.5, 47], [0.5, 36], [0.5, 18]],
  // L'Amérique du Sud.
  [[13, 72], [20, 70], [26, 74], [27.5, 81], [24, 89], [20, 96], [16.5, 99], [14.5, 92], [12.5, 84], [11.5, 77]],
  // L'Irlande.
  [[25, 15.5], [29.5, 14.5], [31, 19.5], [28.5, 23], [25, 21.5]],
  // Le Royaume-Uni.
  [[35, 7.5], [40, 6.5], [42.5, 11.5], [41.5, 19], [37.5, 21.5], [34.5, 16]],
  // La Scandinavie.
  [[44.5, 0], [57, 0], [61, 4], [58.5, 12], [54, 16], [49.5, 13], [46.5, 6]],
  // L'Eurasie : de la péninsule Ibérique à la Corée, l'Italie, la Grèce, l'Anatolie, l'Inde et l'Asie du Sud-Est.
  [
    [14, 51], [17, 46], [25, 44], [27.5, 40], [27, 32], [31, 27], [38, 24.5], [43, 22], [50, 21.5], [56, 18.5], [62, 14], [66, 8],
    [72, 4], [82, 2.5], [92, 4], [99.5, 6], [99.5, 24], [96, 31], [92.5, 37], [89.5, 40.5], [87, 39], [86.5, 45], [84, 49],
    [81.5, 46], [82.5, 39], [80, 40], [77.5, 47], [86, 52], [91, 60], [95.5, 69], [94, 79], [89.5, 81], [86, 75], [84, 67],
    [82.5, 72], [79, 72.5], [76, 63], [72.5, 57], [78, 50.5], [76, 47.5], [69, 48.5], [64.5, 50.5], [66, 58.5], [61.5, 60],
    [58, 53], [56, 48.5], [54, 45], [51.5, 50], [53.5, 58], [50, 58.5], [46.5, 51], [43.5, 45], [39.5, 46.5], [36, 45],
    [37, 56], [30, 60], [21, 61.5], [14.5, 58.5],
  ],
  // Le Japon.
  [[93, 40], [96, 37.5], [98.5, 43.5], [97.5, 52], [94, 52.5], [93.5, 46]],
  // L'Afrique : l'Égypte au nord-est.
  [[36, 64], [48, 62.5], [60, 62.5], [70, 63], [74.5, 68], [70.5, 74], [64.5, 80], [60, 90], [54, 99.5], [48, 99.5], [43.5, 90], [40, 80], [36, 72]],
  // L'Australie.
  [[80, 84.5], [90, 82.5], [97, 85], [98.5, 94], [92, 98.5], [82, 97.5], [78.5, 90.5]],
]

/** Un point dans un polygone (règle du rayon) : chaque territoire doit tomber sur une terre. */
function dedans([x, y]: Point, poly: readonly Point[]): boolean {
  let oui = false
  for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
    const [xi, yi] = poly[i]
    const [xj, yj] = poly[j]
    if (yi > y !== yj > y && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi) oui = !oui
  }
  return oui
}

/** Les territoires qui tomberaient en mer — vide, sauf le vaisseau-mère, qui est dans le ciel. */
export function territoiresEnMer(): string[] {
  return [BASE, ...TERRITOIRES]
    .filter(t => t.cle !== 'vaisseau')
    .filter(t => !TERRES.some(p => dedans([t.x, t.y], p)))
    .map(t => t.cle)
}

/** Une terre en courbe fermée (Catmull-Rom), dans les pixels du croquis. */
function enCourbe(poly: readonly Point[]): string {
  const { gauche, carte, hauteur } = CADRE_DE_LA_CARTE
  const p = poly.map(([x, y]) => [gauche + (x / 100) * carte, (y / 100) * hauteur] as const)
  const n = p.length
  let d = `M ${p[0][0].toFixed(1)} ${p[0][1].toFixed(1)}`
  for (let i = 0; i < n; i++) {
    const [p0, p1, p2, p3] = [p[(i - 1 + n) % n], p[i], p[(i + 1) % n], p[(i + 2) % n]]
    const c1 = [p1[0] + (p2[0] - p0[0]) / 6, p1[1] + (p2[1] - p0[1]) / 6]
    const c2 = [p2[0] - (p3[0] - p1[0]) / 6, p2[1] - (p3[1] - p1[1]) / 6]
    d += ` C ${c1[0].toFixed(1)} ${c1[1].toFixed(1)} ${c2[0].toFixed(1)} ${c2[1].toFixed(1)} ${p2[0].toFixed(1)} ${p2[1].toFixed(1)}`
  }
  return d + ' Z'
}

/** Le croquis : la mer bleu nuit, les terres d'un gris pâle, rien d'autre — ni point, ni nom, que le modèle peindrait. */
export function croquisDeLaCarte(): string {
  const { largeur, hauteur } = CADRE_DE_LA_CARTE
  const enMer = territoiresEnMer()
  if (enMer.length) throw new Error(`Le croquis de la carte laisse en mer : ${enMer.join(', ')}`)
  return (
    `<svg xmlns="http://www.w3.org/2000/svg" width="${largeur}" height="${hauteur}" viewBox="0 0 ${largeur} ${hauteur}">` +
    `<rect width="${largeur}" height="${hauteur}" fill="#0b1630"/>` +
    TERRES.map(p => `<path d="${enCourbe(p)}" fill="#8b98a8" stroke="#b7c2cf" stroke-width="3" stroke-linejoin="round"/>`).join('') +
    '</svg>'
  )
}
