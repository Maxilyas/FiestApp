// Le regard sur la carte de l'Invasion (le propriétaire, le 10 décembre 2026 :
// « lorsque l'on clique sur l'invasion on soit vraiment dans la carte, et que
// l'on bouge pour voir les pays », « on peut se balader dessus ») : où l'on
// regarde dans le monde et de combien de près. Rien que des règles pures —
// la page les applique au doigt, à la molette, au clavier et aux envols vers
// un front —, sans React ni navigateur : `invasion-regard.test.ts` les joue.
//
// Un regard dit le point du monde au milieu de l'écran (`x`, `y`, en unités
// du monde, `MONDE`) et l'échelle (`echelle` : des pixels par unité). Le
// monde se pose sur l'écran par une seule transformation
// (`transformationDuMonde`) ; ce qui doit garder sa taille — les figures, les
// noms, les avatars — se place par `versLEcran`.

export interface Regard {
  x: number
  y: number
  echelle: number
}

/** L'écran, en pixels, et le monde, en unités. */
export interface Cadre {
  largeur: number
  hauteur: number
  monde: { largeur: number; hauteur: number }
}

/** Le plus près : quatre fois le zoom d'ouverture, un pays d'Europe tient l'écran. */
export const ECHELLE_MAX = 2
/** Le monde entier tient l'écran à son plus loin, sans aller au-delà. */
export const echelleMin = (c: Cadre) => Math.min(c.largeur / c.monde.largeur, c.hauteur / c.monde.hauteur)

/**
 * Le regard ramené dans le monde : l'échelle entre ses bornes, et le bord du
 * monde jamais au-delà du bord de l'écran — un monde plus étroit que l'écran
 * se centre.
 */
export function borner(r: Regard, c: Cadre): Regard {
  const echelle = Math.min(ECHELLE_MAX, Math.max(echelleMin(c), r.echelle))
  const axe = (v: number, ecran: number, monde: number) => {
    const demi = ecran / 2 / echelle
    return monde <= 2 * demi ? monde / 2 : Math.min(monde - demi, Math.max(demi, v))
  }
  return { x: axe(r.x, c.largeur, c.monde.largeur), y: axe(r.y, c.hauteur, c.monde.hauteur), echelle }
}

/** Un point de l'écran, dans le monde. */
export const versLeMonde = (r: Regard, c: Cadre, px: number, py: number): [number, number] => [
  r.x + (px - c.largeur / 2) / r.echelle,
  r.y + (py - c.hauteur / 2) / r.echelle,
]

/** Un point du monde, sur l'écran. */
export const versLEcran = (r: Regard, c: Cadre, mx: number, my: number): [number, number] => [
  c.largeur / 2 + (mx - r.x) * r.echelle,
  c.hauteur / 2 + (my - r.y) * r.echelle,
]

/** La transformation CSS du monde : son coin haut gauche à sa place, puis l'échelle. */
export const transformationDuMonde = (r: Regard, c: Cadre): string =>
  `translate3d(${(c.largeur / 2 - r.x * r.echelle).toFixed(2)}px, ${(c.hauteur / 2 - r.y * r.echelle).toFixed(2)}px, 0) scale(${r.echelle.toFixed(4)})`

/** Glisser du doigt : le monde suit le doigt, de ce qu'il a bougé à l'écran. */
export const glisser = (r: Regard, c: Cadre, dx: number, dy: number): Regard => borner({ ...r, x: r.x - dx / r.echelle, y: r.y - dy / r.echelle }, c)

/**
 * Zoomer autour d'un point de l'écran — entre deux doigts, sous la molette,
 * sous un double toucher : le point du monde qui y est y reste.
 */
export function zoomerAutour(r: Regard, c: Cadre, facteur: number, px: number, py: number): Regard {
  const [mx, my] = versLeMonde(r, c, px, py)
  const echelle = Math.min(ECHELLE_MAX, Math.max(echelleMin(c), r.echelle * facteur))
  return borner({ echelle, x: mx - (px - c.largeur / 2) / echelle, y: my - (py - c.hauteur / 2) / echelle }, c)
}

/**
 * Le regard qui montre ces points du monde, avec une marge en pixels de
 * chaque côté (`haut`, `bas` : ce qu'une barre ou une fiche couvre), entre
 * `min` et `max` d'échelle — l'ouverture cadre le front, l'envol vers un
 * territoire le cadre lui et ses voisins.
 */
export function cadrer(
  points: readonly (readonly [number, number])[],
  c: Cadre,
  { marge = 48, haut = 0, bas = 0, min = echelleMin(c), max = ECHELLE_MAX }: { marge?: number; haut?: number; bas?: number; min?: number; max?: number } = {},
): Regard {
  if (points.length === 0) return borner({ x: c.monde.largeur / 2, y: c.monde.hauteur / 2, echelle: echelleMin(c) }, c)
  const xs = points.map(p => p[0])
  const ys = points.map(p => p[1])
  const [x0, x1, y0, y1] = [Math.min(...xs), Math.max(...xs), Math.min(...ys), Math.max(...ys)]
  const libreX = Math.max(1, c.largeur - 2 * marge)
  const libreY = Math.max(1, c.hauteur - 2 * marge - haut - bas)
  const echelle = Math.min(max, Math.max(min, Math.min(libreX / Math.max(1, x1 - x0), libreY / Math.max(1, y1 - y0))))
  // Le milieu des points tombe au milieu de ce que les barres laissent libre, pas de l'écran.
  const decalage = (haut - bas) / 2 / echelle
  return borner({ echelle, x: (x0 + x1) / 2, y: (y0 + y1) / 2 - decalage }, c)
}

/**
 * Un envol d'un regard à l'autre, `t` de 0 à 1 : l'échelle passe par sa
 * moyenne géométrique — un zoom qui double paraît régulier —, et le point
 * regardé suit, adouci au départ et à l'arrivée.
 */
export function entre(a: Regard, b: Regard, t: number): Regard {
  const u = t < 0.5 ? 2 * t * t : 1 - (-2 * t + 2) ** 2 / 2
  const echelle = a.echelle * (b.echelle / a.echelle) ** u
  return { echelle, x: a.x + (b.x - a.x) * u, y: a.y + (b.y - a.y) * u }
}

/** Le temps d'un envol : plus long quand on va loin, jamais plus d'une seconde et quart. */
export function dureeDeLEnvol(a: Regard, b: Regard, c: Cadre): number {
  const ecart = Math.hypot((b.x - a.x) * a.echelle, (b.y - a.y) * a.echelle) / Math.max(c.largeur, c.hauteur)
  const zoom = Math.abs(Math.log2(b.echelle / a.echelle))
  return Math.round(Math.min(1250, 350 + 450 * Math.min(1.5, ecart) + 200 * zoom))
}

/**
 * L'élan d'un glissé relâché : la vitesse du doigt (pixels par milliseconde)
 * qui s'amortit. Rend ce qu'il reste à parcourir à chaque image, jusqu'à
 * l'arrêt — moins d'un pixel par image.
 */
export function elan(vx: number, vy: number, dt: number, frottement = 0.0045): { vx: number; vy: number; dx: number; dy: number; fini: boolean } {
  const k = Math.exp(-frottement * dt)
  const nvx = vx * k
  const nvy = vy * k
  return { vx: nvx, vy: nvy, dx: nvx * dt, dy: nvy * dt, fini: Math.hypot(nvx, nvy) * 16 < 0.5 }
}
